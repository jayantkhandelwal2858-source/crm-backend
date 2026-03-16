// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract CertificateVerification {
    
    struct Certificate {
        bytes32 certificateHash;
        string studentName;
        string certificateName;
        string issuer;
        uint256 issueDate;
        string certificateType;
        bool exists;
    }
    
    // Mapping from certificate hash to certificate details
    mapping(bytes32 => Certificate) public certificates;
    
    // Mapping to track all certificate hashes by index
    bytes32[] public certificateIndices;
    
    // Event for certificate addition
    event CertificateAdded(
        bytes32 indexed hash,
        string studentName,
        string certificateName,
        string issuer,
        uint256 issueDate
    );
    
    // Event for verification
    event CertificateVerified(
        bytes32 indexed hash,
        bool isValid,
        string studentName,
        string certificateName
    );
    
    // Add a new certificate to the blockchain
    function addCertificate(
        bytes32 _certificateHash,
        string memory _studentName,
        string memory _certificateName,
        string memory _issuer,
        uint256 _issueDate,
        string memory _certificateType
    ) public {
        require(!certificates[_certificateHash].exists, "Certificate already exists");
        
        certificates[_certificateHash] = Certificate(
            _certificateHash,
            _studentName,
            _certificateName,
            _issuer,
            _issueDate,
            _certificateType,
            true
        );
        
        certificateIndices.push(_certificateHash);
        
        emit CertificateAdded(
            _certificateHash,
            _studentName,
            _certificateName,
            _issuer,
            _issueDate
        );
    }
    
    // Verify a certificate
    function verifyCertificate(bytes32 _certificateHash) public returns (bool, string memory, string memory, string memory, uint256) {
        Certificate memory cert = certificates[_certificateHash];
        
        if (cert.exists) {
            emit CertificateVerified(_certificateHash, true, cert.studentName, cert.certificateName);
            return (true, cert.studentName, cert.certificateName, cert.issuer, cert.issueDate);
        } else {
            emit CertificateVerified(_certificateHash, false, "", "", 0);
            return (false, "", "", "", 0);
        }
    }
    
    // Get certificate details
    function getCertificateDetails(bytes32 _certificateHash) public view returns (
        bool exists,
        string memory studentName,
        string memory certificateName,
        string memory issuer,
        uint256 issueDate,
        string memory certificateType
    ) {
        Certificate memory cert = certificates[_certificateHash];
        return (
            cert.exists,
            cert.studentName,
            cert.certificateName,
            cert.issuer,
            cert.issueDate,
            cert.certificateType
        );
    }
    
    // Get total certificates count
    function getCertificatesCount() public view returns (uint256) {
        return certificateIndices.length;
    }
}
